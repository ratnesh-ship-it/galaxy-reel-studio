import { createFileRoute, redirect } from '@tanstack/react-router';
export const Route=createFileRoute('/join')({
 head:()=>({meta:[{title:'Join JOMOVERSE — Mission Launch'},{name:'description',content:'Launch your brand mission or create your AI creator identity with JOMOVERSE.'},{property:'og:title',content:'Join JOMOVERSE — Mission Launch'},{property:'og:description',content:'Launch your brand mission or create your AI creator identity with JOMOVERSE.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),
 beforeLoad:()=> { throw redirect({ to: '/dashboard', statusCode: 301 }); }
});
