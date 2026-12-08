# Order schedule fields

The app writes confirmed schedule data to `Order.extendedFields.namespaces` in the
`@admin14744/delivery-scheduler-for-stores` namespace from
`src/lib/server/order-sync.ts`. Wix only accepts and returns those fields after
the app has an Order schema plugin configured.

## Configure in Wix

In the Wix app dashboard, open **Extensions**, create a **Schema Plugin** for
the eCommerce **Order** object, and paste the contents of
[`order-schema-plugin.json`](./order-schema-plugin.json) into its JSON editor.
Confirm the plugin namespace matches
`@admin14744/delivery-scheduler-for-stores`, save it, then release a new app
version so Wix publishes the schema to installed sites.

The schema plugin is configured in the Wix app dashboard; Wix CLI does not
generate it as a project file. Wix does not allow removing a schema plugin after
it is created, so review the field names and namespace before saving.

## Existing orders

After the schema is published, new order events can write these fields. An order
whose event was already marked processed will not automatically be synced again;
the current reconcile endpoint retries only failed and dead-lettered events.
That order needs a one-time resync after confirming its schedule record exists.
The app's `scheduled-orders` collection remains the source of truth if Wix
rejects an extended-field update.
