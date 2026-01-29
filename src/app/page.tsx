import PoemGenerator from '@/components/poem-generator';

export default function Home() {
  return (
    <main className="flex min-h-dvh w-full flex-col items-center justify-center bg-background p-4 py-8 sm:p-6 lg:p-8">
      <PoemGenerator />
    </main>
  );
}
