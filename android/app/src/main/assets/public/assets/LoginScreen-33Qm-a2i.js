import { j as jsxRuntimeExports } from "./vendor-react-BsHdmns0.js";
import { ai as useAuth } from "./index-Cv-0MUm5.js";
import { D as Dumbbell, i as CircleAlert, b as RotateCcw, a5 as LogIn, a6 as UserPlus } from "./vendor-icons-VTX4UHP2.js";
import "./vendor-capacitor-ashYXjaP.js";
import "./vendor-utils-BlsH02dj.js";
import "./vendor-motion-GsQo6U4H.js";
import "./vendor-firebase-DwDfExCd.js";
import "./vendor-data-1YGRjFJz.js";
const LoginScreen = () => {
  const { signIn, skipAuth, authError, retryAuth } = useAuth();
  return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "min-h-[100dvh] bg-[#0E0F10] flex flex-col items-center justify-center p-4 text-center", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "w-full max-w-sm rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 space-y-4", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-3", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-16 h-16 mx-auto rounded-[16px] bg-[#0E0F10] border border-[#26282C] flex items-center justify-center", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Dumbbell, { size: 28, className: "text-[#C87533]" }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] font-semibold tracking-[0.22em] uppercase text-[#9A9DA3] block", children: "SCULPTR LAB" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { className: "text-[1.375rem] leading-[1.2] font-semibold tracking-[-0.02em] text-[#F2F2F0]", children: "Sign in" })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.8125rem] text-[#9A9DA3] leading-relaxed", children: "Sign in to sync your workouts across devices, or continue in guest mode. All features are free." })
    ] }),
    authError && /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "div",
      {
        role: "alert",
        className: "rounded-[12px] bg-[#0E0F10] border border-[#C87533]/50 p-3 text-left flex flex-col gap-2",
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start gap-2 text-[0.75rem] text-[#F2F2F0]", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(CircleAlert, { size: 15, className: "shrink-0 mt-0.5 text-[#C87533]" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: authError })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "button",
            {
              type: "button",
              onClick: retryAuth,
              className: "self-start h-[48px] inline-flex items-center gap-2 px-4 rounded-[12px] bg-[#17181A] border border-[#26282C] text-[0.9375rem] font-medium text-[#F2F2F0]",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(RotateCcw, { size: 16 }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Retry" })
              ]
            }
          )
        ]
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-3", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "button",
        {
          type: "button",
          onClick: signIn,
          className: "w-full h-[48px] flex items-center justify-center gap-2 px-4 bg-[#C87533] text-[#0E0F10] rounded-[12px] font-semibold text-[0.9375rem] transition-colors",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(LogIn, { size: 16 }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Sign in with Google" })
          ]
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "button",
        {
          type: "button",
          onClick: skipAuth,
          className: "w-full h-[48px] flex items-center justify-center gap-2 px-4 bg-[#17181A] text-[#F2F2F0] rounded-[12px] font-medium text-[0.9375rem] border border-[#26282C] transition-colors",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(UserPlus, { size: 16, className: "text-[#9A9DA3]" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Continue as guest" })
          ]
        }
      )
    ] })
  ] }) });
};
export {
  LoginScreen
};
