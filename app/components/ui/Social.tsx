"use client";
import { FaDiscord, FaTelegramPlane, FaVk } from "react-icons/fa";
import { HeaderAction } from "./HeaderAction";
import { socials, type SocialName } from "../../server";

const icons = {
  Discord: FaDiscord,
  Telegram: FaTelegramPlane,
  VK: FaVk,
} satisfies Record<SocialName, typeof FaDiscord>;

function unavailableMessage(name: SocialName): string {
  return name === "Discord"
    ? "Приглашение в Discord пока недоступно."
    : `Ссылка на ${name} пока недоступна.`;
}

type SocialProps = {
  name?: SocialName;
  label?: boolean;
};

export function Social({ name = "Discord", label = false }: SocialProps) {
  const Icon = icons[name];
  return (
    <HeaderAction
      href={socials[name]}
      label={name}
      message={unavailableMessage(name)}
      secondary
      iconOnly={!label}
    >
      <Icon size={label ? 23 : 22} />
      {label && `Наш ${name}`}
    </HeaderAction>
  );
}
