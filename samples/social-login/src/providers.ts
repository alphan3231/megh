/** Button labels and icons for the providers this sample can turn on. */
export const PROVIDER_NAMES: Record<string, string> = {
  github: "GitHub",
  google: "Google",
  microsoft: "Microsoft",
};

export const providerName = (provider: string) => PROVIDER_NAMES[provider] ?? provider;
