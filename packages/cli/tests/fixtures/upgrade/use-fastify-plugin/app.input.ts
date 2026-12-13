import etag from "@fastify/etag";
import { app } from "./app";

app.registerFastifyPlugin(etag);
app.registerFastifyPlugin(etag, { weak: true });
app.onInit(() => {
  app.registerFastifyPlugin(import("@fastify/helmet"));
});
