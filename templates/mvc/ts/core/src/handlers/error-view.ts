export interface ErrorView {
  title: string;
  status: number;
  message: string;
}

/** Data rendered by views/error.ejs, shared by every framework. */
export const errorView = (status: number): ErrorView => {
  if (status === 404) {
    return {
      status,
      title: "Page not found",
      message: "The page you are looking for does not exist.",
    };
  }
  if (status >= 500) {
    return { status, title: "Something went wrong", message: "Please try again later." };
  }
  return { status, title: "Bad request", message: "The request could not be processed." };
};

/** Keeps client errors (4xx) and turns anything else into a 500. */
export const statusOf = (error: unknown): number => {
  const { status, statusCode } = (error ?? {}) as { status?: number; statusCode?: number };
  const code = statusCode ?? status;
  return typeof code === "number" && code >= 400 && code < 500 ? code : 500;
};
