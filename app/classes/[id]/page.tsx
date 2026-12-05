
import BreadCrumbs from '@/components/workshop/BreadCrumbs';
import ImageContainer from '@/components/workshop/ImageContainer';
import { fetchWorkshopDetails } from '@/utils/actions';
import { formatCurrency } from '@/utils/format';
import { redirect } from 'next/navigation';
import AddToCartButton from "@/components/cart/AddToCartButton";


 async function WorkshopDetailsPage({ params }: { params: { id: string } }) {
  const { id } = await params; 
  
  const workshop = await fetchWorkshopDetails(id);
  
  if (!workshop) redirect('/');

  // const images = Array.isArray(workshop.image) ? workshop.image : [workshop.image]; 

  const images = JSON.parse(workshop.image); 


  
    return (
      <section className='container py-10'>
        <BreadCrumbs name={workshop.productName}/>
        <div className='flex flex-col  md:flex-row gap-14 mt-2'>
          <div>
            <ImageContainer images={images} name={workshop.productName} />
          </div>
          
          <div className='flex flex-col'>
                <h1 className='text-3xl font-bold capitalize mb-4'>{workshop.productName}</h1>
              <div className='mb-4'>
                
                <p className='text-base mt-1 font-bold '>Price: CA{formatCurrency(workshop.price)} </p>
                <p>Size: {workshop.size}</p>
                <p>Description: {workshop.description}</p>
                
              </div>

              {/* Add to Cart */}
         
          <AddToCartButton
            id={workshop.id}
            name={workshop.productName}
            price={Number(workshop.price)}
            image={images[0]}
          />


          </div>
          
          
        </div>
        

      </section>
    );
  }
  
  export default WorkshopDetailsPage;