"use client";  // <-- Add this at the very top of the file

import Link from "next/link"
import {usePathname} from "next/navigation"
// First, define the type for each link
export interface NavLink {
    href: string;
    label: string;
  }

  interface NavbarProps {
    links: NavLink[];
    isAuthenticated?: boolean;
    onLogout?: () => void;
  }

export default function Navbar({links, isAuthenticated, onLogout}: NavbarProps) {
  const pathname = usePathname();
  const isActive = (href:string) => pathname === href;
  return(
    <nav className={'bg-gray-400 border-b'}>
      <div className={"container mx-auto max-w-5xl h-14 flex items-center justify-between px-4"}>
        {links.map((link) => (
          <Link key={link.href} href={link.href} className={isActive(link.href) ? "text-blue-600 font-semibold":"text-white hover:text-blue-600"}>
            {link.label}
          </Link>
        ))}
        {isAuthenticated ? (
          <Link key="logout" href="/logout">Logout</Link>
          ) : (
          <Link key="login" href="/login">Login</Link>  
          )}
      </div>     
    </nav>
  );
}
  