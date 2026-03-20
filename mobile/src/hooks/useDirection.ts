import { useTranslation } from "react-i18next";

export function useDirection() {
  const { i18n } = useTranslation();
  const isRTL = i18n.language === "ar";
  return { isRTL, direction: isRTL ? ("rtl" as const) : ("ltr" as const) };
}
