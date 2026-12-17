import { createFileRoute } from '@tanstack/react-router';
import { AdminProjects } from '@/components/admin/AdminProjects';
import { adminHead } from '@/components/admin/AdminShell';
export const Route=createFileRoute('/_authenticated/_admin/admin_/projects')({head:()=>adminHead('Projects'),component:()=><AdminProjects/>});
