import path from "path";
import { Megh } from "@meghjs/core";
import { github, google, microsoft, type OAuthProvider } from "@meghjs/oauth";
import { AppAuthorization } from "./auth/authorization";
import { SessionAuthentication } from "./auth/session.authentication";
import { AuthController } from "./controllers/auth.controller";
import { HomeController } from "./controllers/home.controller";

const app = Megh.createApplication();

// Who is signed in lives in the session (SESSION_SECRET). Pages that need a
// signed-in user send browsers to /login.
app.useSession({ loginPath: "/login", maxAge: "8h" });
app.useAuthentication(SessionAuthentication);
app.useAuthorization(AppAuthorization);

// The Sign out button is a plain HTML form, so its POST arrives as
// application/x-www-form-urlencoded. This parses that body type; without it
// Fastify answers 415 Unsupported Media Type.
app.useMethodOverride();

// Sign in with GitHub, plus Google and Microsoft when their client IDs are in
// .env (a provider without one stops the app at startup, so the optional ones
// are added only when set). Each provider reads <NAME>_CLIENT_ID and
// <NAME>_CLIENT_SECRET; its callback URL is APP_URL + /auth/<name>/callback.
// The state cookie is sealed with SESSION_SECRET (or OAUTH_SECRET, when set).
const providers: Record<string, OAuthProvider> = {
  github: github({ enterpriseUrl: process.env.GITHUB_ENTERPRISE_URL || undefined }),
};
if (process.env.GOOGLE_CLIENT_ID) providers.google = google();
if (process.env.MICROSOFT_CLIENT_ID) {
  providers.microsoft = microsoft({ tenant: process.env.MICROSOFT_TENANT || "common" });
}
app.useOAuth({ providers });

// views/**/*.megh.html, styled with the Megh UI kit in public/css.
app.useViews({ root: path.join(process.cwd(), "views") });
app.useStaticFiles({ root: path.join(process.cwd(), "public"), prefix: "/static/" });

app.useControllers([HomeController, AuthController]);

export default app;
