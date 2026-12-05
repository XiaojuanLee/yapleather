import LoadingCards from '@/components/card/LoadingCards';
import { Suspense } from 'react';
import CategoriesList from '@/components/home/CategoriesList';
import WorkshopContainer from '@/components/home/WorkshopContainer';

function AllProductsPage({
  searchParams,
}: {
  searchParams: { category?: string; };
}) {
  return (
    <div>
      <section className='container py-10'>
        <div className="md:flex justify-center">
          <CategoriesList category={searchParams.category} />
        </div>
        <Suspense fallback={<LoadingCards />}>
          <WorkshopContainer
          category={searchParams.category}
          />
        </Suspense>
      </section>
      
      
    </div>
  );
}
export default AllProductsPage;
