export const BREADLINES_URL = "https://breadlinesmarkets.com/";

/** Returns the Breadlines home URL. Can append the mint once Breadlines supports a URL parameter. */
export function breadlinesUrl(mint: string): string {
  void mint;
  return BREADLINES_URL;
}
