export default function PostDate({ date }: { date: string }) {
  return (
    <time dateTime={date}>
      {new Date(date).toLocaleDateString("en-GB", { dateStyle: "long", timeZone: "UTC" })}
    </time>
  );
}
