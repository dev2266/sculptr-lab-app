import { r as reactExports, j as jsxRuntimeExports } from "./vendor-react-BsHdmns0.js";
import { u as useToast, h as haptics, t as toLocalDateKey, d as dbService } from "./index-Cv-0MUm5.js";
import { f as CameraDirection, b as Camera$1, c as CameraSource, e as CameraResultType, F as Filesystem, D as Directory, S as Share } from "./vendor-capacitor-ashYXjaP.js";
import { X, x as Camera, R as RefreshCw, a1 as Download, s as Share2 } from "./vendor-icons-VTX4UHP2.js";
const PumpMode = ({ onClose }) => {
  const { showToast } = useToast();
  const [capturedImage, setCapturedImage] = reactExports.useState(null);
  const [facingMode, setFacingMode] = reactExports.useState(CameraDirection.Front);
  const capturePhoto = async () => {
    try {
      const image = await Camera$1.getPhoto({
        quality: 90,
        allowEditing: false,
        resultType: CameraResultType.DataUrl,
        source: CameraSource.Camera,
        direction: facingMode
      });
      if (image.dataUrl) {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement("canvas");
          const context = canvas.getContext("2d");
          if (context) {
            canvas.width = img.width;
            canvas.height = img.height;
            context.drawImage(img, 0, 0);
            context.fillStyle = "rgba(200, 117, 51, 0.85)";
            context.font = "600 36px sans-serif";
            context.textAlign = "right";
            context.fillText("SCULPTR LAB", canvas.width - 20, canvas.height - 56);
            context.font = "600 20px sans-serif";
            context.fillText((/* @__PURE__ */ new Date()).toLocaleDateString(), canvas.width - 20, canvas.height - 28);
            setCapturedImage(canvas.toDataURL("image/png"));
            haptics.success();
          }
        };
        img.src = image.dataUrl;
      }
    } catch (err) {
      if (err instanceof Error && (err.message.includes("User cancelled") || err.message.includes("cancelled"))) {
        return;
      }
      console.error("Error capturing photo:", err);
      showToast("Camera access failed or was cancelled", "error");
    }
  };
  const downloadPhoto = async () => {
    if (capturedImage) {
      try {
        const today = toLocalDateKey(/* @__PURE__ */ new Date());
        await dbService.savePumpImage(today, capturedImage);
        const fileName = `sculptr-lab-checkin-${(/* @__PURE__ */ new Date()).getTime()}.png`;
        const base64Data = capturedImage.split(",")[1];
        await Filesystem.writeFile({
          path: fileName,
          data: base64Data,
          directory: Directory.Documents
        });
        showToast("Photo saved", "success");
        haptics.success();
      } catch (err) {
        console.error("Error saving photo:", err);
        showToast("Failed to save photo", "error");
      }
    }
  };
  const sharePhoto = async () => {
    if (capturedImage) {
      try {
        await Share.share({
          title: "Sculptr Lab Check-in",
          text: "Workout check-in photo.",
          url: capturedImage,
          dialogTitle: "Share photo"
        });
        haptics.success();
      } catch (err) {
        console.error("Error sharing:", err);
      }
    }
  };
  const toggleCamera = () => {
    setFacingMode((prev) => prev === CameraDirection.Front ? CameraDirection.Rear : CameraDirection.Front);
    haptics.light();
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "fixed inset-0 z-[100] bg-[#0E0F10] flex flex-col", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "px-4 h-[56px] pt-[env(safe-area-inset-top)] border-b border-[#26282C] flex justify-between items-center bg-[#0E0F10] shrink-0", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] font-semibold tracking-[0.2em] uppercase text-[#9A9DA3] block leading-none", children: "SCULPTR LAB" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#F2F2F0] leading-tight mt-0.5", children: "Progress photo" })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "button",
        {
          type: "button",
          onClick: onClose,
          "aria-label": "Close",
          className: "w-[44px] h-[44px] bg-[#17181A] border border-[#26282C] rounded-full flex items-center justify-center text-[#F2F2F0]",
          children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { size: 20 })
        }
      )
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex-1 relative overflow-hidden flex items-center justify-center p-4", children: !capturedImage ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col items-center gap-4 text-center", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-20 h-20 rounded-[16px] bg-[#17181A] border border-[#26282C] flex items-center justify-center", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Camera, { size: 32, className: "text-[#9A9DA3]" }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.9375rem] font-medium text-[#F2F2F0]", children: "Take a progress photo" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.8125rem] text-[#9A9DA3] mt-1", children: "Stored locally with your training logs" })
      ] })
    ] }) : /* @__PURE__ */ jsxRuntimeExports.jsx(
      "img",
      {
        src: capturedImage,
        loading: "lazy",
        decoding: "async",
        className: "w-full h-full object-contain rounded-[16px]",
        alt: "Captured check-in"
      }
    ) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "px-4 pt-3 pb-[max(env(safe-area-inset-bottom),16px)] bg-[#17181A] border-t border-[#26282C] flex justify-around items-center shrink-0", children: !capturedImage ? /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "button",
        {
          type: "button",
          onClick: toggleCamera,
          "aria-label": "Switch camera",
          className: "w-12 h-12 bg-[#17181A] border border-[#26282C] rounded-full flex items-center justify-center text-[#F2F2F0]",
          children: /* @__PURE__ */ jsxRuntimeExports.jsx(RefreshCw, { size: 20 })
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "button",
        {
          type: "button",
          onClick: capturePhoto,
          "aria-label": "Capture photo",
          className: "w-16 h-16 bg-[#C87533] rounded-full flex items-center justify-center",
          children: /* @__PURE__ */ jsxRuntimeExports.jsx(Camera, { size: 24, className: "text-[#0E0F10]" })
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-12" })
    ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-3 w-full max-w-md", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-3 gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            type: "button",
            onClick: () => setCapturedImage(null),
            className: "h-[48px] rounded-[12px] bg-[#17181A] border border-[#26282C] flex items-center justify-center gap-2 text-[0.9375rem] font-medium text-[#F2F2F0]",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(RefreshCw, { size: 16 }),
              "Retake"
            ]
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            type: "button",
            onClick: downloadPhoto,
            className: "h-[48px] rounded-[12px] bg-[#17181A] border border-[#26282C] flex items-center justify-center gap-2 text-[0.9375rem] font-medium text-[#F2F2F0]",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Download, { size: 16 }),
              "Save"
            ]
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            type: "button",
            onClick: sharePhoto,
            className: "h-[48px] rounded-[12px] bg-[#17181A] border border-[#26282C] flex items-center justify-center gap-2 text-[0.9375rem] font-medium text-[#F2F2F0]",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Share2, { size: 16 }),
              "Share"
            ]
          }
        )
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "button",
        {
          type: "button",
          onClick: onClose,
          className: "w-full h-[48px] bg-[#C87533] text-[#0E0F10] rounded-[12px] font-semibold text-[0.9375rem]",
          children: "Done"
        }
      )
    ] }) })
  ] });
};
export {
  PumpMode as P
};
