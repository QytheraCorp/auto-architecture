import { Catch, HttpException, type ArgumentsHost, type ExceptionFilter } from "@nestjs/common";
import { toFrameworkErrorResponse } from "../../../interfaces/http/http.js";
import type { RawResponse } from "./send.js";

/** Gives Nest's own errors (unknown route, malformed JSON...) the project's `{ error }` shape. */
@Catch()
export class HttpErrorFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const error =
      exception instanceof HttpException
        ? { statusCode: exception.getStatus(), message: exception.message }
        : exception;
    const response = toFrameworkErrorResponse(error);

    host.switchToHttp().getResponse<RawResponse>().status(response.statusCode).json(response.body);
  }
}
