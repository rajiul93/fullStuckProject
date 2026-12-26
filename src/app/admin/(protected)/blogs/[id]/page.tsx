import BlogForm from '@/components/admin/blog-form';

export default async function EditBlogPage({ params }: { params: Promise<{ id: string }> }) {
  return <BlogForm id={(await params).id} />;
}
