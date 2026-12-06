import * as Mp4Muxer from "mp4-muxer";

export interface WebCodecsExportOptions {
  canvas: HTMLCanvasElement;
  durationSeconds: number;
  fps?: number;
  bitrate?: number;
  width?: number;
  height?: number;
  filename?: string;
  onProgress?: (percent: number) => void;
}

/**
 * Hardware-accelerated client-side video exporter using WebCodecs API & mp4-muxer.
 * Directly records WebGL canvas frames to a broadcast-grade MP4 container with zero server wait times.
 */
export async function exportCanvasWithWebCodecs(
  canvas: HTMLCanvasElement,
  options: WebCodecsExportOptions
): Promise<Blob> {
  const fps = options.fps || 60;
  const width = options.width || canvas.width;
  const height = options.height || canvas.height;
  const totalFrames = Math.max(1, Math.ceil(options.durationSeconds * fps));

  // 1. Initialize in-memory MP4 Muxer container
  const muxer = new Mp4Muxer.Muxer({
    target: new Mp4Muxer.ArrayBufferTarget(),
    video: {
      codec: "avc",
      width,
      height,
    },
    fastStart: "in-memory",
  });

  // 2. Hardware-accelerated VideoEncoder path
  if (typeof window !== "undefined" && "VideoEncoder" in window && "VideoFrame" in window) {
    const videoEncoder = new VideoEncoder({
      output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
      error: (e) => console.error("[WebCodecsExporter] Encoding error:", e),
    });

    await videoEncoder.configure({
      codec: "avc1.420034", // H.264 Main Profile Level 5.2
      width,
      height,
      bitrate: options.bitrate || 14_000_000, // 14 Mbps for crisp 1080p/4K
      framerate: fps,
    });

    const frameDurationMicros = (1 / fps) * 1_000_000;

    for (let frameIdx = 0; frameIdx < totalFrames; frameIdx++) {
      const timestampMicros = frameIdx * frameDurationMicros;
      const keyFrame = frameIdx % (fps * 2) === 0;

      const videoFrame = new VideoFrame(canvas, {
        timestamp: timestampMicros,
        duration: frameDurationMicros,
      });

      videoEncoder.encode(videoFrame, { keyFrame });
      videoFrame.close();

      if (options.onProgress) {
        options.onProgress(Math.round(((frameIdx + 1) / totalFrames) * 100));
      }

      // Yield event loop every 12 frames to preserve UI responsiveness
      if (frameIdx % 12 === 0) {
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
    }

    await videoEncoder.flush();
    videoEncoder.close();
    muxer.finalize();

    const buffer = muxer.target.buffer;
    return new Blob([buffer], { type: "video/mp4" });
  }

  // 3. Fallback to MediaRecorder stream capture for browsers without VideoEncoder
  return new Promise((resolve, reject) => {
    try {
      const stream = canvas.captureStream(fps);
      const mimeType = MediaRecorder.isTypeSupported("video/mp4")
        ? "video/mp4"
        : "video/webm;codecs=vp9";

      const recorder = new MediaRecorder(stream, { mimeType });
      const chunks: Blob[] = [];

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };

      recorder.onstop = () => {
        resolve(new Blob(chunks, { type: mimeType }));
      };

      recorder.onerror = (err) => reject(err);
      recorder.start();

      setTimeout(() => {
        if (recorder.state === "recording") {
          recorder.stop();
        }
      }, options.durationSeconds * 1000);
    } catch (err) {
      reject(err);
    }
  });
}

/**
 * Triggers native browser file download from a Blob.
 */
export function triggerBlobDownload(blob: Blob, filename: string = "cartoon_master_4k.mp4"): void {
  if (typeof window === "undefined") return;
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
