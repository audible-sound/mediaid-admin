import axios from "axios";

const IMGBB_API_URL = "https://api.imgbb.com/1/upload";
const IMGBB_API_KEY = import.meta.env.VITE_IMG_BB_KEY;

export interface ImgBBUploadResponse {
  data: {
    id: string;
    title: string;
    url_viewer: string;
    url: string;
    display_url: string;
    width: number;
    height: number;
    size: number;
    time: number;
    expiration: number;
    image: {
      filename: string;
      name: string;
      mime: string;
      extension: string;
      url: string;
    };
    thumb: {
      filename: string;
      name: string;
      mime: string;
      extension: string;
      url: string;
    };
    medium: {
      filename: string;
      name: string;
      mime: string;
      extension: string;
      url: string;
    };
    delete_url: string;
  };
  success: boolean;
  status: number;
}

export interface ImgBBError {
  error: {
    message: string;
    code: number;
    context: string;
  };
  status_code: number;
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      // Remove data URL prefix
      const base64 = result.split(",")[1];
      resolve(base64);
    };
    reader.onerror = (error) => reject(error);
    reader.readAsDataURL(file);
  });
}

export async function uploadImageToImgBB(file: File): Promise<string> {
  if (!IMGBB_API_KEY) {
    throw new Error("imgBB API key is not configured. Please set VITE_IMG_BB_KEY environment variable.");
  }

  try {
    // Convert file to base64
    const base64Image = await fileToBase64(file);

    // Prepare form data
    const formData = new FormData();
    formData.append("key", IMGBB_API_KEY);
    formData.append("image", base64Image);

    // Upload to imgBB
    const response = await axios.post<ImgBBUploadResponse>(IMGBB_API_URL, formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });

    if (response.data.success && response.data.data?.url) {
      return response.data.data.url;
    } else {
      throw new Error("Upload failed: Invalid response from imgBB");
    }
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const imgBBError = error.response?.data as ImgBBError;
      if (imgBBError?.error) {
        throw new Error(`imgBB upload failed: ${imgBBError.error.message}`);
      }
      throw new Error(`imgBB upload failed: ${error.message}`);
    }
    throw error;
  }
}
