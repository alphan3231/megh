import { AuthUser, Authorized, Controller, Get, Results } from "@meghjs/core";
import { OAuthManager } from "@meghjs/oauth";
import { providerName } from "../providers";
import type { User } from "../services/users.service";

@Controller("/")
export class HomeController {
  constructor(private readonly oauth: OAuthManager) {}

  /** Only for signed-in users: everyone else is sent to /login, and back here after. */
  @Authorized()
  @Get("/")
  home(@AuthUser() user: User) {
    // Providers this user can still link: on, and no account of theirs yet.
    const linkable = this.oauth
      .providers()
      .filter((p) => !user.accounts.some((a) => a.startsWith(`${p}:`)))
      .map((p) => ({ id: p, name: providerName(p) }));
    return Results.View("home", { user, linkable });
  }
}
