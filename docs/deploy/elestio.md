---
sidebar_position: 3
title: Elestio (Compact)
description: Install Flow Steward Compact on an Elestio CI/CD server.
---

# Install Compact on Elestio

The Elestio recipe tested in September 2026 runs three Compose services on one
dedicated VM: Compact, PostgreSQL with the required Flow Steward extensions,
and RabbitMQ. It uses prebuilt public container images and does not build the
application or require its private source code.

The tested public configuration repository contains `docker-compose.yml` and
`elestio.yml`. The first defines the services, persistent volumes, dependency
health checks and image digests. The second fills in Elestio's deployment
commands, generated passwords and HTTPS reverse proxy settings.

The Elestio interface, external deployment template and image availability have
not been revalidated by the current product-source review. Check the current
template before deploying, especially its image references, environment settings,
port mapping and volumes. Product behavior described below is supported on main;
this does not establish that a corresponding image release has been published
or that every behavior is present in the historical image pinned below.

All three services share one Compose network on one VM, like the canonical
Docker installation. The template therefore declares the same local broker
context: RabbitMQ answers as `rabbitmq-fs` on that network, Compact sets
`RABBITMQ_HOST=rabbitmq-fs` and `FS_RABBITMQ_TRANSPORT_MODE=compose-local`, and
the broker publishes no host port. Do not change the broker host name or
publish its port; any other broker needs verified `amqps`. See
[RabbitMQ transport](../reference/environment-variables#rabbitmq-transport).

Fresh GitHub-template acceptance on **2026-09-28** used Compact source
`31652e30e9c65b16576e9a4b3d105072c24b8337`.
It covered generated credentials, HTTPS readiness, first-administrator creation,
browser sign-in, users/projects/jobs/status CLI commands, graceful shutdown,
and a restart preserving the user, existing sessions, a file and runtime keys.
AI-provider execution and backup/restore were outside this installation check.

## Before you start

- Activate an Elestio account with credit and a service quota. New-account
  approval may require a support request before a VM can be created.
- Connect a GitHub account to Elestio CI/CD and review the OAuth permissions.
  The deployment repository contains public configuration only. Organization
  access is not required when deploying your own fork.
- Use a fresh VM and fresh volumes for a new installation. This recipe does
  not migrate an existing database.
- Review the current price before creating the pipeline. Our September 2026
  test used Netcup Nuremberg, **4 CPU / 8 GB RAM / 100 GB storage**, quoted at
  **$0.0411/hour**, approximately **$30/month** at 730 hours. These resources
  are shared by the three containers. This is a tested size, not a measured
  minimum; prices and availability can change.

## Deploy

The following steps describe the tested September 2026 template and Elestio
interface. Verify the equivalent settings in the current interface and template.

1. Fork the [public deployment repository](https://github.com/Flow-Steward/flow-steward-deploy)
   into your GitHub account. This copies configuration, not application images.
2. In Elestio, open **CI/CD → GitHub → Import Git Repository**. Choose your fork.
3. Choose **Deploy on a new VM**, a provider, region and suitable plan. Give
   the target a name, then continue to **Configuration**.
4. Select the branch containing both configuration files. Set the pipeline
   name to `flow-steward-compact`. Confirm that Elestio selected **Docker Compose**,
   build command `docker-compose pull`, and run command `docker-compose up -d`.
5. Verify the generated environment settings and the reverse proxy route:
   **HTTPS 443 → HTTP 172.17.0.1:3000** in the tested template. Confirm that this
   matches the current template's host port mapping. Leave additional HTTP Basic
   Auth off; Flow Steward provides its own sign-in. Create the CI/CD pipeline.
6. Wait for the pipeline to finish and the public `/health/ready` endpoint to
   return HTTP 200. The tested configuration starts PostgreSQL and RabbitMQ
   before Compact initialization. A VM marked **Running** does not yet mean the
   application is ready.

Import the template through GitHub. Do **not** paste `random_password` into
the manual Docker Compose environment editor: in our direct-paste test,
Elestio kept that literal text as the password. Template import expanded it in
the tested deployment; verify that the current import generates values.
The generated password values are secrets; do not copy them into Git.

## Check DNS before connecting an OAuth provider

If your public Flow Steward domain is a CNAME to the Elestio VM hostname,
verify that the application container resolves it to public addresses. The
website can open in a browser while Docker receives a loopback address from
the VM's resolver. In Shopify setup, that can produce **The configured
hostname must resolve to an allowed public address** when you register the
OAuth Redirect URI.

Open the Elestio VM terminal or connect over SSH. Use `docker ps` to find the
application container. The Elestio Compact template uses the `compact` service.
For a Scalable installation on an Elestio VM, use the `fs-app` service.

Replace the hostnames and the container name with those from your deployment.
Use the hostname from the configured public HTTPS URL for `public_host` and
the CNAME target for `vm_host`.

```bash
public_host=flow-steward.example.com
vm_host=your-vm.vm.elestio.app
app_container=your-application-container

docker exec -i "$app_container" python - "$public_host" <<'PY'
import ipaddress
import socket
import sys

records = socket.getaddrinfo(sys.argv[1], 443, proto=socket.IPPROTO_TCP)
for address in sorted({record[4][0] for record in records}):
    print(address, "public=" + str(ipaddress.ip_address(address).is_global))
PY
```

All returned addresses should be public. If you see `127.0.1.1` or another
loopback address, compare the VM resolver with public DNS. These commands
assume the VM uses the `systemd-resolved` DNS stub at `127.0.0.53`.

```bash
grep -nF "$vm_host" /etc/hosts
dig +noall +answer @127.0.0.53 "$public_host" A
dig +noall +answer @1.1.1.1 "$vm_host" A
```

If `/etc/hosts` maps the full Elestio hostname to `127.0.1.1`, the VM
resolver returns that address, and public DNS returns a public IP, back up
the VM's hosts file and edit the matching line.

```bash
sudo cp -a /etc/hosts "/etc/hosts.before-oauth.$(date +%Y%m%d-%H%M%S)"
sudoedit /etc/hosts
```

For example, change `127.0.1.1 your-vm.vm.elestio.app your-vm` to
`127.0.1.1 your-vm`, keeping the VM's short hostname. If provisioning
manages this file, make the equivalent change in its persistent configuration
so the entry stays corrected after reboot. See
[cloud-init's hosts file settings](https://cloudinit.readthedocs.io/en/latest/reference/modules.html#update-etc-hosts).

Run `sudo resolvectl flush-caches`, then repeat the container check. Once it
returns only public addresses, select **Retry redirect registration** in
Flow Steward. Confirm the warning clears and the redirect URI is ready to copy
into Shopify's allowed redirection URLs. This DNS correction does not require
a Flow Steward restart.

## Create the first administrator

Open the pipeline logs and find `Flow Steward has no administrator yet`.
Privately open the complete one-time setup URL printed there. It includes the
token needed by `/bootstrap` and expires after **15 minutes**. Opening the
public application URL without this token cannot authorize first-user creation.
If the log prints only `/bootstrap#setup-token=...`, prepend your application's
public HTTPS origin. The setup page removes the token from the address bar;
if you reload and lose it, reopen the original unexpired link.

If the link expires while no user exists, open the VM's **Open terminal** and
restart only Compact:

```bash
cd /opt/app/flow-steward-compact
docker compose restart compact
docker compose logs --tail=100 compact
```

Read the fresh setup URL, or use an earlier link if the log says it remains
valid. Do not remove any volumes to regenerate a link. Automatic link generation
requires local authentication and first-administrator bootstrap to be enabled,
with no separately configured setup token.

## Use the administrative CLI

Elestio's VM terminal opens on the Docker host. Run the packaged CLI inside
Compact; you do not need a source checkout or manual secret exports:

```bash
cd /opt/app/flow-steward-compact
docker compose exec compact flow-steward --help
docker compose exec compact flow-steward --json users list
docker compose exec compact flow-steward status
```

The directory follows the pipeline name in the tested deployment. If you chose
another name, replace `flow-steward-compact` in the path. Confirm the service is
named `compact` in your template. For an interactive container shell:

```bash
docker compose exec compact sh
flow-steward users --help
```

Inside the container, application files are under `/app` and persistent files
under `/data`. The CLI works from any directory. As an alternative to the
first-user web form, run this from the VM terminal and answer its prompts:

```bash
docker compose exec compact flow-steward users create --role admin --plain
```

Host installation and stack commands, and `users issue-bootstrap-token`, are
not available in the packaged CLI. Use Elestio and Compose for deployment
operations.

## Persistence, updates and cleanup

In the tested template, only Compact is exposed through Elestio's HTTPS proxy.
PostgreSQL and RabbitMQ are private to the Compose network. The three named
volumes hold database, broker and application data. Confirm these settings in
the current template. Restarting Compact preserves mounted persistent data;
deleting volumes does not.

GitHub CI/CD can redeploy when you push to its configured branch; verify the
pipeline's current trigger settings. Review changes before syncing your fork,
especially image digests and database upgrade requirements. Keep one Compact
instance with this configuration. Restart and replacement temporarily interrupt
access; wait for readiness before retrying.

Arrange and test backups of all three persistent stores before keeping real
data. A provider VM backup is not evidence that application-level recovery
has been tested.

After a disposable test, remove its pipeline and VM rather than leaving an
unused server running. Confirm that no billable test resources remain in the
Elestio dashboard. Keep production volumes and backups whenever the
installation is intended to resume.
