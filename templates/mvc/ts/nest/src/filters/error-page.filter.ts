import { Catch, HttpException, type ArgumentsHost, type ExceptionFilter } from "@nestjs/common";
import { errorView, statusOf } from "../handlers/error-view.js";

interface ViewResponse {
  status(code: number): { render(view: string, data: object): void };
}

/** Renders views/error.ejs for every error (unknown page, exceptions...). */
@Catch()
export class ErrorPageFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const status = statusOf(
      exception instanceof HttpException ? { status: exception.getStatus() } : exception,
    );
    if (status >= 500) console.error(exception);

    host
      .switchToHttp()
      .getResponse<ViewResponse>()
      .status(status)
      .render("error", errorView(status));
  }
}
