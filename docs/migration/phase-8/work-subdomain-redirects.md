# Work subdomain redirect decision

Status: **redirect activation intentionally inactive**

`work.ssegu.com` remains an active content host and continues serving its own
content. Do not import or enable redirects from that host to the primary site.
The primary site's static redirect rules only apply to requests that reach its
Cloudflare Pages project and do not alter `work.ssegu.com`.
