import type { APIRoute } from 'astro';
import { BlobServiceClient } from '@azure/storage-blob';

export const prerender = false;

export const GET: APIRoute = async () => {
  try {
    const connectionString = import.meta.env.AZURE_STORAGE_CONNECTION_STRING;
    const containerName = import.meta.env.AZURE_STORAGE_CONTAINER_NAME || 'imagenes';

    if (!connectionString) {
      return new Response(
        JSON.stringify({ error: 'Azure Storage connection string not configured' }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const blobServiceClient = BlobServiceClient.fromConnectionString(connectionString);
    const containerClient = blobServiceClient.getContainerClient(containerName);

    const exists = await containerClient.exists();
    if (!exists) {
      return new Response(
        JSON.stringify({ images: [] }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // List all blobs in the container
    const images = [];
    for await (const blob of containerClient.listBlobsFlat()) {
      const blobClient = containerClient.getBlobClient(blob.name);
      images.push({
        name: blob.name,
        url: blobClient.url,
        size: blob.properties.contentLength,
        contentType: blob.properties.contentType,
        createdOn: blob.properties.createdOn,
        lastModified: blob.properties.lastModified,
      });
    }

    // Sort by creation date (newest first)
    images.sort((a, b) => {
      const dateA = a.createdOn ? new Date(a.createdOn).getTime() : 0;
      const dateB = b.createdOn ? new Date(b.createdOn).getTime() : 0;
      return dateB - dateA;
    });

    return new Response(
      JSON.stringify({ images }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('List images error:', error);
    return new Response(
      JSON.stringify({ 
        error: 'Failed to list images',
        details: error instanceof Error ? error.message : 'Unknown error'
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
};
