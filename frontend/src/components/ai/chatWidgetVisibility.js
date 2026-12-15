const HIDDEN_CHAT_ROUTES = /^\/(checkout|account|orders)(\/|$)/;

export const isChatWidgetVisible = (pathname) =>
  !HIDDEN_CHAT_ROUTES.test(pathname);
