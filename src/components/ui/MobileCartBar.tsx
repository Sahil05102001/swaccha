import { useMemo } from "react";
import { Box, ButtonBase, Typography } from "@mui/material";
import ShoppingBagOutlinedIcon from "@mui/icons-material/ShoppingBagOutlined";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import { useLocation, useNavigate } from "react-router-dom";

import { useCart } from "@/features/cart/hooks/useCart";

// Pages where the bar would get in the way.
const HIDDEN_PREFIXES = [
  "/cart",
  "/checkout",
  "/orders/success",
  "/login",
  "/register",
  "/forgot-password",
];

export function useMobileCartBar() {
  const { pathname } = useLocation();
  const { data: items } = useCart();

  return useMemo(() => {
    const list = items ?? [];
    const count = list.reduce((n, i) => n + i.quantity, 0);
    const total = list.reduce((n, i) => n + i.product.price * i.quantity, 0);
    const hiddenHere = HIDDEN_PREFIXES.some((p) => pathname.startsWith(p));

    return { count, total, visible: count > 0 && !hiddenHere };
  }, [items, pathname]);
}

export default function MobileCartBar() {
  const navigate = useNavigate();
  const { count, total, visible } = useMobileCartBar();

  if (!visible) return null;

  return (
    <Box
      sx={{
        display: { xs: "block", md: "none" },
        position: "fixed",
        left: { xs: 10, sm: 16 },
        right: { xs: 10, sm: 16 },
        // Sits just above the floating bottom navigation.
        bottom: "calc(80px + env(safe-area-inset-bottom, 0px))",
        zIndex: 1199,

        // One short slide-up when the bar first appears. Transform and
        // opacity only, so it stays smooth on low-end phones.
        animation: "cartBarIn 220ms ease-out",
        "@keyframes cartBarIn": {
          from: { transform: "translateY(16px)", opacity: 0 },
          to: { transform: "translateY(0)", opacity: 1 },
        },
        "@media (prefers-reduced-motion: reduce)": { animation: "none" },
      }}
    >
      <ButtonBase
        onClick={() => navigate("/cart")}
        aria-label={`View cart, ${count} ${count === 1 ? "item" : "items"}, total ₹${total.toLocaleString("en-IN")}`}
        sx={{
          width: "100%",
          height: 52,
          px: 1.75,
          borderRadius: "14px",
          justifyContent: "space-between",
          bgcolor: "#00DDEB",
          color: "#071207",
          boxShadow: "0 4px 14px rgba(0,0,0,0.18)",
          WebkitTapHighlightColor: "transparent",
          "&.Mui-focusVisible": { outline: "2px solid #000", outlineOffset: 2 },
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.25, minWidth: 0 }}>
          <ShoppingBagOutlinedIcon sx={{ fontSize: 22 }} />
          <Box sx={{ textAlign: "left", minWidth: 0 }}>
            <Typography sx={{ fontSize: "0.7rem", fontWeight: 600, lineHeight: 1.1 }}>
              {count} {count === 1 ? "item" : "items"}
            </Typography>
            <Typography sx={{ fontSize: "0.95rem", fontWeight: 800, lineHeight: 1.2 }}>
              ₹{total.toLocaleString("en-IN")}
            </Typography>
          </Box>
        </Box>

        <Box sx={{ display: "flex", alignItems: "center" }}>
          <Typography sx={{ fontSize: "0.9rem", fontWeight: 700 }}>View cart</Typography>
          <ChevronRightRoundedIcon sx={{ fontSize: 22 }} />
        </Box>
      </ButtonBase>
    </Box>
  );
}