function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export async function uploadImage(file: File): Promise<string> {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch("/api/admin/images", {
    method: "POST",
    body: formData,
  });

  let payload: unknown;

  try {
    payload = await response.json();
  } catch {
    throw new Error("The image upload returned an invalid response.");
  }

  if (!isRecord(payload)) {
    throw new Error("The image upload returned an invalid response.");
  }

  if (!response.ok) {
    throw new Error(
      typeof payload.error === "string"
        ? payload.error
        : "The image could not be uploaded.",
    );
  }

  if (typeof payload.url !== "string") {
    throw new Error("The image upload returned no image URL.");
  }

  return payload.url;
}
