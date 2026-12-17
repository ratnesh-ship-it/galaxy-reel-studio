import { createFileRoute } from '@tanstack/react-router';
import { AdminContests } from '@/components/admin/AdminContests';
import { adminHead } from '@/components/admin/AdminShell';
export const Route=createFileRoute('/_authenticated/_admin/admin_/contests')({head:()=>adminHead('Contests'),component:()=><AdminContests/>});
