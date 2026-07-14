export const normalizeCanvasAccessToken = (value: string): string => {
  let token = value.trim().replace(/^Bearer\s+/i, "").trim();
  if (
    token.length >= 2 &&
    ((token.startsWith('"') && token.endsWith('"')) || (token.startsWith("'") && token.endsWith("'")))
  ) {
    token = token.slice(1, -1);
  }
  return token.replace(/\s+/g, "");
};
