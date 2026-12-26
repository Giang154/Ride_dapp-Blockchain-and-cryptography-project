import { useEffect, useState } from "react";

// Mỗi trang của website là một màn hình 16:9. Menu trên cùng chuyển giữa các trang này.
export const PAGES = [
  ["home", "Trang chủ"],
  ["about", "Giới thiệu"],
  ["vehicles", "Phương tiện"],
  ["safety", "An toàn"],
  ["drive", "Tài xế"],
  ["support", "Hỗ trợ"],
];

const read = () => {
  const h = window.location.hash.slice(1);
  return PAGES.some(([k]) => k === h) ? h : "home";
};

export function usePage() {
  const [page, setPage] = useState(read);
  useEffect(() => {
    const on = () => { setPage(read()); window.scrollTo(0, 0); };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  return page;
}
