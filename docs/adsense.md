# AdSense

Production builds load the AdSense client and request configured placements once their containers
have a measurable width. The shared loader watches for dynamically inserted placements and for
responsive layout changes, including slots that become measurable after a hidden panel is shown.
The publisher client and ad slot IDs are public values and are documented in `.env.example`.

Local development uses visible placeholders unless `PUBLIC_ADSENSE_ENABLED=true` is explicitly
set. Production builds enable ads by default; set `PUBLIC_ADSENSE_ENABLED=false` to disable them.
The analytics cookie choice controls Google Analytics only; it does not gate AdSense requests.

To override the default public IDs in a deployment, configure `PUBLIC_ADSENSE_CLIENT` and
`PUBLIC_ADSENSE_SLOT` in the build environment, then redeploy. Google controls whether a requested
placement receives an ad based on account status, site authorization, inventory and visitor
settings.
