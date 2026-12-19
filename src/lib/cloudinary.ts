const CLOUDINARY_UPLOAD_URL = "https://api.cloudinary.com/v1_1";

export type UploadedPhoto = {
  url: string;
  publicId: string;
};

export async function uploadToCloudinary(file: File): Promise<UploadedPhoto> {
  const cloud = process.env.CLOUDINARY_CLOUD_NAME;
  const key = process.env.CLOUDINARY_API_KEY;
  const secret = process.env.CLOUDINARY_API_SECRET;

  if (!cloud || !key || !secret) {
    throw new Error("Cloudinary is not configured.");
  }

  const form = new FormData();
  form.append("file", file, file.name || "photo.jpg");
  form.append("folder", "mafia-avatars");

  const auth = Buffer.from(`${key}:${secret}`).toString("base64");
  const response = await fetch(`${CLOUDINARY_UPLOAD_URL}/${cloud}/image/upload`, {
    method: "POST",
    headers: { Authorization: `Basic ${auth}` },
    body: form,
  });

  const data = (await response.json().catch(() => ({}))) as {
    secure_url?: string;
    public_id?: string;
    error?: { message?: string };
  };

  if (!response.ok || !data.secure_url) {
    throw new Error(data?.error?.message || "Photo upload failed.");
  }

  return { url: data.secure_url, publicId: data.public_id ?? "" };
}
