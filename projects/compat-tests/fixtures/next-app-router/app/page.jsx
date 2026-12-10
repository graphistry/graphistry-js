// A React Server Component (no 'use client'): it renders the client wrapper below.
import GraphClient from './graph-client';

export default function Page() {
    return <main data-page="server"><GraphClient dataset="Miserables" /></main>;
}
