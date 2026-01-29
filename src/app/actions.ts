
'use server';

import { generatePoemFromImage } from '@/ai/flows/generate-poem-from-image';
import { z } from 'zod';

const PoemSchema = z.object({
  photoDataUri: z.string().min(1, { message: 'Image is required.' }),
});

export async function getPoemAction(formData: FormData) {
  const validatedFields = PoemSchema.safeParse({
    photoDataUri: formData.get('photoDataUri'),
  });

  if (!validatedFields.success) {
    return { error: 'Invalid input. An image is required.' };
  }

  const { photoDataUri } = validatedFields.data;

  try {
    const result = await generatePoemFromImage({ photoDataUri });
    if (result && result.poem) {
      return { poem: result.poem };
    }
    return { error: 'Failed to generate poem. The AI could not produce a result.' };
  } catch (e) {
    console.error('Poem Generation Error:', e);
    return { error: 'An unexpected error occurred on the server. Please try again.' };
  }
}
