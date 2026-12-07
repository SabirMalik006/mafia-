import JoinScreen from "@/components/JoinScreen";

export const instant = false;

export default async function GamePage({
  params,
}: {
  params: Promise<{ gameId: string }>;
}) {
  const { gameId } = await params;
  return <JoinScreen gameId={gameId} />;
}
