import { permanentRedirect } from "next/navigation";

type Props = { params: Promise<{ nickname: string }> };

export default async function LegacyPlayerPage({ params }: Props) {
  const { nickname } = await params;
  permanentRedirect(`/players/${encodeURIComponent(nickname)}`);
}
