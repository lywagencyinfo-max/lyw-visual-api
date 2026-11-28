import type { AnchorHTMLAttributes } from "react";
import { navigate } from "./router";

export default function Link({ href, children, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  if (href.startsWith("#")) return <a href={href} {...rest}>{children}</a>;
  return (
    <a
      href={"#" + (href.split("?")[0].replace(/^\//, "") || "accueil")}
      {...rest}
      onClick={(e) => {
        e.preventDefault();
        navigate(href);
      }}
    >
      {children}
    </a>
  );
}
