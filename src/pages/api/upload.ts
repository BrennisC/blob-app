import type { APIRoute } from 'astro';
import { BlobServiceClient } from '@azure/storage-blob';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  try {
    const connectionString = import.meta.env.AZURE_STORAGE_CONNECTION_STRING;
    const containerName = import.meta.env.AZURE_STORAGE_CONTAINER_NAME || 'charlas';

    if (!connectionString) {
      return new Response(
        JSON.stringify({ error: 'Azure Storage connection string not configured' }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const formData = await request.formData();
    const file = formData.get('image') as File;

    if (!file) {
      return new Response(
        JSON.stringify({ error: 'No image file provided' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];

    if (!validTypes.includes(file.type)) {
      return new Response(
        JSON.stringify({ error: 'Invalid file type. Only images are allowed.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const blobServiceClient = BlobServiceClient.fromConnectionString(connectionString);
    const containerClient = blobServiceClient.getContainerClient(containerName);

    await containerClient.createIfNotExists({
      access: 'blob', // Public read access for blobs
    });

    const timestamp = Date.now();
    const fileExtension = file.name.split('.').pop();
    const blobName = `${timestamp}-${Math.random().toString(36).substring(7)}.${fileExtension}`;

    const blockBlobClient = containerClient.getBlockBlobClient(blobName);

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    await blockBlobClient.upload(buffer, buffer.length, {
      blobHTTPHeaders: {
        blobContentType: file.type,
      },
    });

    const blobUrl = blockBlobClient.url;

    return new Response(
      JSON.stringify({ 
        success: true, 
        url: blobUrl,
        name: blobName,
        size: file.size,
        type: file.type
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Upload error:', error);
    return new Response(
      JSON.stringify({ 
        error: 'Failed to upload image',
        details: error instanceof Error ? error.message : 'Unknown error'
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
};
