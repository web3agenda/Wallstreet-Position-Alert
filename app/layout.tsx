export const metadata = {
  title: "Wallstreet Alert",
  description: "TradingView webhook alerts via Africa's Talking SMS",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
