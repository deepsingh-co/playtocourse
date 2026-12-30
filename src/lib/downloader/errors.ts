export class DownloaderError extends Error {
  code: string;
  hint?: string;
  status: number;

  constructor(message: string, options: { code?: string; hint?: string; status?: number } = {}) {
    super(message);
    this.name = "DownloaderError";
    this.code = options.code ?? "DOWNLOAD_FAILED";
    this.hint = options.hint;
    this.status = options.status ?? 422;
  }
}
