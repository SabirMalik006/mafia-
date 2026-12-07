import HostView from "./HostView";

export const instant = false;

export default async function HostPage({
  params,
  searchParams,
}: {
  params: Promise<{ gameId: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { gameId } = await params;
  const sp = await searchParams;
  const token = typeof sp.t === "string" ? sp.t : null;
  return <HostView gameId={gameId} urlToken={token} />;
}
