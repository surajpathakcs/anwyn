"use client";

import Link from "next/link";
import { Button, type LinkButtonProps } from "anwyn/button";

/** A Button that moves between pages with Next.js's own link. */
export const LinkButton = (props: LinkButtonProps) => <Button as={Link} {...props} />;
