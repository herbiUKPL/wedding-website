<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/banner-dark.png">
  <img alt="Wedding website: the invitation, RSVPs with a guest list, and a photo album your guests fill from their phones" src="docs/screenshots/banner-light.png">
</picture>

# Wedding website

A self-hosted wedding website: the invitation and the day's details for your guests, an RSVP with a guest list,
and a shared photo album guests add to from their phones. Up to three languages, set up and edited from your phone
or computer, no database, one Docker container.

**[Put it online](#put-it-online)** · [Try it on your computer](#try-it-on-your-computer-first) ·
[Looking after it](#looking-after-it) · [Languages](#languages) · [Privacy](#privacy)

## What it does

- **The invitation.** Your names and date, a cover photo, a timetable, venues with directions, what to wear, travel
  between venues, questions and gifts. Switch off any section you don't need.
- **Up to three languages.** English, Polish and Vietnamese are included, and you can add any other (Thai, German,
  Japanese…) from admin, writing its text yourself or uploading a translated file. Guests get their phone's language
  when it's one of yours and can switch at the top of every page.
- **Your look.** Pick a colour, one of four font pairs and how the date is written.
- **RSVP with a guest list.** Add each person or household with the parts of the day they're invited to and how many
  people can come. Each invitation gets its own link and a short code for paper invitations, so nobody can reply for
  the dinner if they're only invited to the ceremony. An optional open form takes replies from anyone, for the parts
  of the day you choose. Totals per part of the day, and a spreadsheet download.
- **Photo album.** Guests sign in with the password from the invitation (or a link or QR code that signs them in),
  upload straight from their phones, and see everyone's photos. You approve each photo first. Hearts, comments
  (approved by you), a download of everything, and a public gallery of the photos you pick. Location data is removed
  from every photo.
- **Admin.** Approve photos and comments, edit every word on the site in each language side by side, see visitor
  numbers (counted without cookies), make share links and QR codes, add admins, change the colour, and download a
  backup of everything.
- **Email notifications, if you want them.** Connect any email service (a Gmail app password works) and get an email
  when photos are waiting, comments arrive or guests reply, as they happen or once a day. Emails only ever go to you.

![The home page on a computer](docs/screenshots/home.png)

| On a phone | The album | Replying to an invitation |
| --- | --- | --- |
| ![The home page on a phone](docs/screenshots/home-phone.png) | ![Guests' photos in the album](docs/screenshots/album-phone.png) | ![An invitation's RSVP page](docs/screenshots/rsvp-phone.png) |

| Setup | Approving guests' photos |
| --- | --- |
| ![Setup wizard](docs/screenshots/setup.png) | ![Photos waiting for approval](docs/screenshots/admin-photos.png) |

| Editing the timetable | The guest list and replies |
| --- | --- |
| ![Content editor](docs/screenshots/admin-content.png) | ![Guest list](docs/screenshots/admin-rsvp.png) |

## Put it online

It takes about 15 minutes, and you only need to copy a few commands. If you've never used a server before, any
"how to set up an Ubuntu VPS" guide covers the parts before step 1.

### What you need

- **A server** running Linux (Ubuntu or Debian are easiest) that you can reach with `ssh`. The smallest plan from
  most hosting companies (1 GB of memory) is enough. Guests' photos take space: allow about 5 GB per 1,000 photos.
- **[Docker](https://docs.docker.com/engine/install/)**, with Compose, and **git**. To check, run
  `docker compose version` and `git --version` on the server.
- **A domain name**, like `ourwedding.com`, from any domain seller.

### 1. Point your domain at the server

In your domain seller's DNS settings, add two `A` records with your server's IP address:

| Type | Name | Value |
| --- | --- | --- |
| `A` | `@` (the domain itself) | your server's IP address |
| `A` | `www` | your server's IP address |

If your DNS is on Cloudflare, set both to **DNS only** (the grey cloud) for now. Changes can take up to an hour to
reach everyone. Once `ping ourwedding.com` shows your server's address, carry on.

### 2. Open ports 80 and 443

The website needs both: 80 to get its HTTPS certificate and 443 for visitors. On Ubuntu with `ufw` turned on:

```sh
sudo ufw allow 80,443/tcp
```

Some hosts also have a firewall in their control panel (often called a "cloud firewall" or "security group").
If yours does, open 80 and 443 there too.

### 3. Download and start it

On the server, with your own domain in place of `ourwedding.com`:

```sh
git clone https://github.com/herbiUKPL/wedding-website.git wedding
cd wedding
echo "DOMAIN=ourwedding.com" > .env
docker compose up -d --build
```

(If Docker says you don't have permission, put `sudo` in front of each `docker` command.)

The first start takes a few minutes while it builds. [Caddy](https://caddyserver.com) then gets your HTTPS
certificate and renews it by itself.

### 4. Set up your website

Get your setup code. It makes sure only you can claim the website:

```sh
docker compose logs wedding
```

Look for a line like `New website: open /setup and enter the setup code 507E-9CE6-901F`. Open
`https://ourwedding.com`. The setup wizard asks for the code, then for your names and date, languages, a colour and
cover photo, your admin login, and the album password for your guests. Everything can be changed later in Settings.

Your website starts hidden: guests see a "Coming soon" page while you write your own text. After setup:

1. Write your text on the **Content** pages. They start with example text.
2. Add your partner in **Settings → People**, so they get their own login.
3. Make share links and QR codes for your invitations on **Share**.
4. Open the website to guests in **Settings → Website**.

You'll find admin at `https://ourwedding.com/admin` any time.

### Already running a reverse proxy?

If nginx, Nginx Proxy Manager, Traefik or another proxy already uses ports 80 and 443 on your server, use
`compose.proxy.yaml` instead. It runs only the website, without Caddy:

```sh
docker network create wedding-proxy
docker network connect wedding-proxy <your proxy's container name>
echo "COMPOSE_FILE=compose.proxy.yaml" > .env
docker compose up -d --build
```

Then point your proxy at `http://wedding:3000`, and allow uploads of up to 50 MB (in nginx and Nginx Proxy
Manager: `client_max_body_size 50m;`). Keep the `wedding-proxy` network for the proxy and the website only: the
website trusts whoever connects to it to report the visitor's address. Set `BEHIND_CLOUDFLARE=true` only if your
site is behind Cloudflare's proxy and the server accepts web traffic from Cloudflare alone.

### Try it on your computer first

You don't need a server or a domain to try it, only [Docker Desktop](https://www.docker.com/products/docker-desktop/):

```sh
docker compose -f compose.local.yaml up -d --build
docker compose -f compose.local.yaml logs wedding   # the setup code
```

Then open http://localhost:8080.

### If something goes wrong

- **`Set DOMAIN in a .env file`**: the `.env` file is missing or doesn't say `DOMAIN=...`. Run `cat .env` in the
  `wedding` folder to check.
- **`port is already allocated` / `address already in use`**: another web server is using port 80 or 443. Stop it,
  or follow "Already running a reverse proxy?" above.
- **The browser warns about the certificate, or the site doesn't load**: usually the domain doesn't point at the
  server yet, or a firewall blocks port 80 or 443. Fix that and wait: Caddy keeps trying by itself.
  `docker compose logs caddy` shows why it failed.
- **Lost the setup code**: `docker compose logs wedding` shows it again, or run
  `docker exec wedding cat /data/setup-code.txt`.
- **Guests see "Coming soon"**: the website is still hidden. Open it in Settings → Website.
- **Photos won't upload**: the server may be low on disk space (`df -h`). Uploads pause when less than 2 GB is free.
- **Is it running?** `docker compose ps` lists what runs, and `docker compose logs -f wedding` shows what the website
  is doing (Ctrl+C to stop watching).

## Looking after it

- **Updates.** In the `wedding` folder: `git pull && docker compose up -d --build`. Your text and photos are kept
  separately from the code, so updates don't touch them.
- **What's new.** [CHANGELOG.md](CHANGELOG.md) lists what changed in each version. Admins see it too, from the
  foot of the Settings pages.
- **Backups.** Settings → Website → Download a backup gives you every photo, your text and your replies in one
  zip. Do it after the wedding, once guests have added their photos. Admin passwords and the email password are
  left out on purpose, so a copy of the zip can't be used to sign in.
- **A full copy of the server's data**, to move to another server or keep somewhere safe:

  ```sh
  docker compose stop wedding
  docker run --rm -v wedding_wedding_data:/data:ro -v "$PWD":/backup alpine tar czf /backup/wedding-data.tar.gz -C /data .
  docker compose start wedding
  ```

  The volume is named after the folder you cloned into (`wedding_wedding_data` for a folder called `wedding`;
  `docker volume ls` lists them). To restore it on a new server, clone and set up `.env` as above, copy
  `wedding-data.tar.gz` into the folder, then run:

  ```sh
  docker compose create
  docker run --rm -v wedding_wedding_data:/data -v "$PWD":/backup alpine tar xzf /backup/wedding-data.tar.gz -C /data
  docker compose up -d
  ```

  Everything comes back, logins and the album password included, and existing QR codes keep working.
- **Lost every admin password?** On the server:

  ```sh
  docker exec wedding node src/reset-password.js          # lists the admins
  docker exec wedding node src/reset-password.js "Alex"   # prints a new password for Alex
  docker restart wedding
  ```

- **Maintenance mode** (Settings → Website) shows guests a "Back soon" page while you make changes.
- **Email notifications** are in Settings → Website. Any email service that offers SMTP works; with Gmail, use an
  [app password](https://support.google.com/accounts/answer/185833), not your normal one.

## Settings for the server (all optional)

Add them to `.env` in the `wedding` folder, one per line (like `MIN_FREE_GB=5`), then run `docker compose up -d`.

| Setting | What it does |
| --- | --- |
| `PUBLIC_URL` | The address used in share links and QR codes. Usually not needed: it can be set in Settings. |
| `BASE_PATH` | Serve the site in a folder, like `/wedding` for `example.com/wedding`. |
| `BEHIND_CLOUDFLARE` | `true` when the site is behind Cloudflare's proxy, so rate limits see real visitor addresses. |
| `MIN_FREE_GB` | Guest uploads pause when the disk has less free space than this (default 2). |
| `TRUST_PROXY` | How many reverse proxies are in front (default 1, for Caddy or nginx), or the proxy's address (like `172.20.0.5`). Set `false` if the app is reached directly with no proxy, or rate limits could be dodged. |
| `SUPPORT_URL` | The "buy me a coffee" link admins see after setup and at the foot of Settings (the app's maker by default). Set it empty (`SUPPORT_URL=`) to remove it everywhere; an address that isn't `https://` counts as empty. Guests never see it, and admins can also hide it in Settings → Website. |
| `PROXY_NETWORK` | With `compose.proxy.yaml`: the Docker network your proxy and the website share (default `wedding-proxy`). |
| `LAUNCH_PING` | `false` switches off the one-time hello to the maker for good, and hides its boxes (see [Privacy](#privacy)). |
| `MAX_UPLOADS` | Photos processed at once (default 6). Extra uploads are asked to retry a moment later, which keeps memory use small. |

## Languages

English, Polish and Vietnamese come fully translated. To add another (say Thai), type its code in Settings →
Languages, or in the setup wizard. Every box on the Content pages then gets a line for it, and Content → Buttons
and messages holds the site's own text (menus, buttons, the RSVP form). Anything not written yet shows your main
language. Dates follow the language, and scripts like Thai, Japanese or Hindi get a matching Noto font.

To translate everything at once, download a language file in Settings → Languages, translate it (an AI chat does
this well: keep the keys and `{placeholders}` as they are), and upload it to your language. Lines that would break a
placeholder are skipped and listed.

Right-to-left languages (Arabic, Hebrew) aren't supported yet.

## Privacy

- **One hello to the maker, once.** When you open your website to guests, it tells the person who made this
  app that a new wedding website went live: the app version, how many languages it has, and a random number
  made for this. Nothing about you or your guests. You can untick it just before you open the website, or set
  `LAUNCH_PING=false`, and nothing is ever sent. There's a second box, off unless you tick it, to share your
  website's address too: only so the maker can see the real weddings it's used for. Like any web request, it
  comes from your server's IP address, which isn't kept.
- Visitor numbers are counted on your own server without cookies or tracking scripts. IP addresses aren't saved
  with them; the server log does note the address of failed sign-in attempts.
- Photos are re-encoded on upload, which removes location and camera data.
- Pages ask search engines not to index them, and `robots.txt` asks AI crawlers to stay away.
- The fonts load from Google Fonts, which sees each visitor's IP address. In the EU this may need a mention in
  your privacy notice.
- Guests' browsers get one random cookie id, used only so a heart counts once and a guest can see or change their
  own comments and RSVP.

## Made with Wedding website

Every guest page ends with a small "Made with Wedding website" link back here, and admins see a "buy the maker
a coffee" link. Both are quiet on purpose. The licence lets you remove them, but if this saved you time, please
keep them: the credit is how other couples find the project, and the coffee keeps it going.

## Your responsibilities

This is free software that you run yourself, with no warranty (see [LICENSE](LICENSE)). If you run a copy:

- You're in charge of your guests' data (names, photos, comments, RSVP replies) and of telling them how it's used.
  In the UK and EU, that makes you the data controller.
- Keep the server and this code up to date, and keep backups of the data volume.
- Only upload photos you're allowed to share, and remove any a guest asks you to take down.

Security problems: see [SECURITY.md](SECURITY.md).

## Under the hood

Node.js and Express, server-rendered pages with a little JavaScript, [sharp](https://sharp.pixelplumbing.com) for
photos. Everything is stored as files in `/data`: photos, `content.json` (your text), `accounts.json` (hashed
passwords), `rsvps.json`, `social.json`, `stats.json`.

## Licence

MIT, see [LICENSE](LICENSE). The demo cover photo is by
[Bruno Ngarukiye on Unsplash](https://unsplash.com/photos/a-beautifully-set-outdoor-dining-table-with-floral-arrangements-olOdSVw5THI),
under the [Unsplash License](https://unsplash.com/license). Fonts: Bricolage Grotesque and Newsreader from Google Fonts.
