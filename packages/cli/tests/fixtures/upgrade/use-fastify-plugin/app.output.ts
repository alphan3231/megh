import etag from "@fastify/etag";
import { app } from "./app";

app.useFastifyPlugin(etag);
app.useFastifyPlugin(etag, { weak: true });
app.onInit(() => {
  app.useFastifyPlugin(import("@fastify/helmet"));
});
