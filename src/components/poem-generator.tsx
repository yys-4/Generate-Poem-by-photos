
'use client';

import { useState, useRef, useCallback, useTransition } from 'react';
import Image from 'next/image';
import { Upload, Sparkles, Download, Trash2, LoaderCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { getPoemAction } from '@/app/actions';

export default function PoemGenerator() {
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [poem, setPoem] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const dataUri = reader.result as string;
        setImagePreview(dataUri);
        setPoem(null);

        startTransition(async () => {
          const formData = new FormData();
          formData.append('photoDataUri', dataUri);
          const result = await getPoemAction(formData);

          if (result.error) {
            toast({ title: 'Error', description: result.error, variant: 'destructive' });
            resetState();
          } else if (result.poem) {
            setPoem(result.poem);
          }
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const resetState = () => {
    setImagePreview(null);
    setPoem(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleDownload = useCallback(async () => {
    if (!imagePreview || !poem) return;

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      toast({ title: 'Error', description: 'Could not create image. Your browser may be unsupported.', variant: 'destructive' });
      return;
    }

    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.src = imagePreview;

    img.onload = async () => {
      // Load fonts
      try {
        await document.fonts.load('16px Alegreya');
        await document.fonts.load('bold 20px Belleza');
      } catch (e) {
        console.warn("Couldn't load fonts for canvas, using fallback.");
      }

      // Set canvas size, using a standard 1080x1350 portrait for social media
      const canvasWidth = 1080;
      const canvasHeight = 1350;
      canvas.width = canvasWidth;
      canvas.height = canvasHeight;

      // Draw image as background (cover)
      const hRatio = canvasWidth / img.width;
      const vRatio = canvasHeight / img.height;
      const ratio = Math.max(hRatio, vRatio);
      const centerShift_x = (canvasWidth - img.width * ratio) / 2;
      const centerShift_y = (canvasHeight - img.height * ratio) / 2;
      ctx.drawImage(img, 0, 0, img.width, img.height, centerShift_x, centerShift_y, img.width * ratio, img.height * ratio);

      // Add a dark overlay for text readability
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);

      // --- Draw Poem ---
      ctx.fillStyle = 'white';
      const maxTextWidth = canvasWidth - 160; // 80px padding on each side
      const x = canvasWidth / 2;
      let y = 150;

      // Draw Title (from app name)
      ctx.font = '52px Belleza';
      ctx.textAlign = 'center';
      ctx.fillText('Poetical Visions', x, y);
      y += 100;

      // Draw Poem Text
      ctx.font = '36px Alegreya';
      const lines = poem.split('\n');
      lines.forEach(line => {
        if (line.trim() === '') { // Handle empty lines (stanzas)
          y += 30;
        } else {
          // Manual word wrap
          let currentLine = '';
          const words = line.split(' ');
          for (let i = 0; i < words.length; i++) {
            const testLine = currentLine + words[i] + ' ';
            const metrics = ctx.measureText(testLine);
            if (metrics.width > maxTextWidth && i > 0) {
              ctx.fillText(currentLine, x, y);
              y += 50; // line height
              currentLine = words[i] + ' ';
            } else {
              currentLine = testLine;
            }
          }
          ctx.fillText(currentLine, x, y);
          y += 50;
        }
      });
      
      // Trigger download
      const link = document.createElement('a');
      link.download = 'poetical-vision.png';
      link.href = canvas.toDataURL('image/png');
      link.click();
    };

    img.onerror = () => {
      toast({ title: 'Error', description: 'Could not load the image for download.', variant: 'destructive' });
    };
  }, [imagePreview, poem, toast]);
  

  const Uploader = () => (
    <Card className="w-full max-w-md animate-in fade-in duration-500">
      <CardHeader className="text-center">
        <CardTitle className="font-headline text-4xl">Poetical Visions</CardTitle>
        <CardDescription className="font-body text-base">Transform your images into evocative poems.</CardDescription>
      </CardHeader>
      <CardContent>
        <div
          className="flex h-48 w-full cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-border bg-background/50 transition-colors hover:bg-accent/50"
          onClick={() => fileInputRef.current?.click()}
        >
          <Upload className="mb-2 h-8 w-8 text-muted-foreground" />
          <p className="text-muted-foreground">Click to upload an image</p>
          <p className="text-xs text-muted-foreground">PNG, JPG, WEBP</p>
        </div>
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          className="hidden"
          accept="image/png, image/jpeg, image/webp"
        />
      </CardContent>
    </Card>
  );

  const PoemView = () => (
    <div className="w-full max-w-5xl animate-in fade-in-50 duration-700">
      <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
        <div className="relative aspect-square w-full overflow-hidden rounded-lg shadow-lg">
          {imagePreview && <Image src={imagePreview} alt="Uploaded preview" layout="fill" objectFit="cover" />}
          {isPending && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/50">
              <LoaderCircle className="h-10 w-10 animate-spin text-white" />
            </div>
          )}
        </div>
        <div className="flex flex-col rounded-lg bg-card p-6 shadow-lg">
          <h2 className="mb-4 flex items-center gap-2 font-headline text-2xl">
            <Sparkles className="h-6 w-6 text-primary" />
            Your Poem
          </h2>
          {isPending || !poem ? (
            <div className="space-y-3">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-4/6" />
            </div>
          ) : (
            <Textarea
              value={poem}
              onChange={(e) => setPoem(e.target.value)}
              className="h-full flex-grow resize-none border-0 bg-transparent p-0 text-lg !ring-0 !ring-offset-0 focus:outline-none focus-visible:ring-0"
              placeholder="Your poem appears here..."
            />
          )}
          <div className="mt-6 flex flex-wrap gap-2 pt-4 border-t">
            <Button onClick={handleDownload} disabled={isPending || !poem}>
              <Download className="mr-2 h-4 w-4" /> Download
            </Button>
            <Button variant="outline" onClick={resetState}>
              <Trash2 className="mr-2 h-4 w-4" /> Start Over
            </Button>
          </div>
        </div>
      </div>
    </div>
  );

  return imagePreview ? <PoemView /> : <Uploader />;
}
