import { Readable } from "node:stream";
import type { UploadApiResponse } from "cloudinary";
import { v2 as cloudinary } from "cloudinary";
import { requireAdmin } from "@/lib/auth";

const maxImageSize = 10 * 1024 * 1024;
const allowedImageTypes = ["image/jpeg", "image/png", "image/webp"];

function getCloudinaryErrorDetails(error: unknown) {
  if (error instanceof Error) {
    return {
      name: error.name,
      message: error.message,
      httpCode: undefined,
    };
  }

  if (typeof error === "object" && error !== null) {
    const name =
      "name" in error && typeof error.name === "string"
        ? error.name
        : "CloudinaryError";
    const message =
      "message" in error && typeof error.message === "string"
        ? error.message
        : "Unknown error";
    const httpCode =
      "http_code" in error && typeof error.http_code === "number"
        ? error.http_code
        : undefined;

    return { name, message, httpCode };
  }

  return {
    name: "UnknownError",
    message: "Unknown error",
    httpCode: undefined,
  };
}

function isSameOriginRequest(request: Request) {
  const origin = request.headers.get("origin");
  const requestHost =
    request.headers.get("x-forwarded-host")?.split(",")[0].trim() ??
    request.headers.get("host");

  if (!origin || !requestHost) {
    return false;
  }

  try {
    return new URL(origin).host === requestHost;
  } catch {
    return false;
  }
}

function hasExpectedImageSignature(fileType: string, file: Buffer) {
  if (fileType === "image/png") {
    return file
      .subarray(0, 8)
      .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  }

  if (fileType === "image/jpeg") {
    return file[0] === 255 && file[1] === 216 && file[2] === 255;
  }

  return (
    fileType === "image/webp" &&
    file.toString("ascii", 0, 4) === "RIFF" &&
    file.toString("ascii", 8, 12) === "WEBP"
  );
}

export async function POST(request: Request) {
  await requireAdmin();

  if (!isSameOriginRequest(request)) {
    return Response.json(
      { error: "Request origin is not allowed." },
      { status: 403 },
    );
  }

  const contentLength = Number(request.headers.get("content-length"));
  if (
    Number.isFinite(contentLength) &&
    contentLength > maxImageSize + 128_000
  ) {
    return Response.json(
      { error: "Choose an image smaller than 10 MB." },
      { status: 413 },
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return Response.json(
      { error: "The image upload form is invalid." },
      { status: 400 },
    );
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return Response.json(
      { error: "Choose an image to upload." },
      { status: 400 },
    );
  }

  if (!allowedImageTypes.includes(file.type)) {
    return Response.json(
      { error: "Choose a PNG, JPEG, or WebP image." },
      { status: 415 },
    );
  }

  if (file.size === 0) {
    return Response.json(
      { error: "The selected image is empty." },
      { status: 400 },
    );
  }

  if (file.size > maxImageSize) {
    return Response.json(
      { error: "Choose an image smaller than 10 MB." },
      { status: 413 },
    );
  }

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    return Response.json(
      { error: "Cloudinary image uploads are not configured." },
      { status: 503 },
    );
  }

  const image = Buffer.from(await file.arrayBuffer());
  if (!hasExpectedImageSignature(file.type, image)) {
    return Response.json(
      { error: "The selected file is not a valid PNG, JPEG, or WebP image." },
      { status: 415 },
    );
  }

  try {
    cloudinary.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret,
      secure: true,
    });

    const uploaded = await new Promise<UploadApiResponse>((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: "ore-blog",
          resource_type: "image",
          allowed_formats: ["jpg", "jpeg", "png", "webp"],
        },
        (error, result) => {
          if (error) {
            reject(error);
            return;
          }

          if (!result) {
            reject(new Error("Cloudinary returned no upload result."));
            return;
          }

          resolve(result);
        },
      );

      Readable.from([image]).pipe(uploadStream);
    });

    return Response.json({ url: uploaded.secure_url });
  } catch (error) {
    console.error(
      "Cloudinary image upload failed:",
      getCloudinaryErrorDetails(error),
    );
    return Response.json(
      { error: "Cloudinary could not process the image. Try again." },
      { status: 502 },
    );
  }
}
