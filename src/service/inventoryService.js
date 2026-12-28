const mongoose = require('mongoose');
const MenuItem = require('../models/MenuItem');
const InventoryReservation = require('../models/InventaryReservation');

const reserveInventory = async(
  {
    orderId,
    outletId,
    items 
  }
) => {
  // 1. Validate and aggregate duplicate items.
  const itemMap = new Map();
  for(const item of items){

    const quantity = Number(item.quantity);
    
    if(
      !mongoose.isValidObjectId(item._id) || 
      !Number.isSafeInteger(quantity) || 
      quantity <= 0
    ){
      throw new Error('INVALID_INVENTORY_REQUEST');
    }

    const id = String(item._id);

    itemMap.set(
      id, (itemMap.get(id) || 0) + quantity
    );
  }

  const aggregatedItems = [...itemMap].map(
    ([itemId,quantity]) => (
      {
        itemId,
        quantity 
      }
    )
  );
  // 2. Check whether this order already has a reservation

  const existing = await InventoryReservation.findOne(
    {
      orderId
    }
  )
  if(existing){
    if(existing.status === 'RESERVED' || existing.status === 'CONFIRMED'){
      return existing;
    } 
    throw new Error("RESERVATION_ALREADY_CLOSED");
  }

  const session = await mongoose.startSession();

  try {
    let reservation;
    await session.withTransaction(
      async()=>{
        for(const item of aggregatedItems){
          const updatedItem = await MenuItem.findOneAndUpdate(
            {
              _id:item.itemId,
              outlet:outletId,
              stock:{
                $gte:item.quantity,
              },
              isAvailable:true,
              status:'Active',
            },
            [
              {
                $set:{
                  stock:{
                    $subtract:['$stock',item.quantity]      // Decrease stock by quantity.
                  }
                }
              },
              {
                $set:{
                  isAvailable:{
                    $gt:['$stock',0]                        // if stock is 0 then false or true.
                  }
                }
              }
            ],
            {
              new :true,
              session,
              updatePipeline: true
            }
          );
          if(!updatedItem){
            throw new Error(`INSUFFICIENT_STOCK:${item.itemId}`);
          }
        }

        const created = await InventoryReservation.create(
          [
            {
              orderId,
              outletId,
              items:aggregatedItems,
              status:'RESERVED',
              expiresAt: new Date(
                Date.now()+ 5*60*1000
              )
            }
          ],
          {
            session
          }
        )

        reservation = created[0]; 
      }
    )

    return reservation;
  } catch (error) {
    // A concurrent retry may have created this order's reservation

    if(error.code === 11000){
      const existing = await InventoryReservation.findOne(
        {
          orderId
        }
      )

      if(existing) return existing;
    }
    throw error;
  }finally{
    await session.endSession();
  }
}


const releaseInventory = async(orderId)=>{
  const session = await mongoose.startSession();

  try {
    let released = false;
    await session.withTransaction(
      async()=>{
        const reservation = await InventoryReservation.findOneAndUpdate(
          {
            orderId,
            status:'RESERVED'
          },
          {
            $set:{
              status:'RELEASED'
            }
          },
          {
            new :true,
            session
          }
        );
        if(!reservation){
          return;
        }

        // Restore all requested stock
        for(const item of reservation.items){
          await MenuItem.updateOne(
            {
              _id:item.itemId,
              outlet: reservation.outletId 
            },
            [
              {
                $set:{
                  stock:{
                    $add:['$stock',item.quantity]
                  }
                }
              },
              {
                $set:{
                  isAvailable:{
                    $and:[
                      {
                        $gt:['$stock',0]
                      },
                      {
                        $eq:['$status','Active']
                      }
                    ]
                  }
                }
              }
            ],
            {
              session,
              updatePipeline: true
            }
          )
        }
        released = true;
      }
    );
    return{
      success:true,
      released
    }
  }finally {
    await session.endSession();
  }
}

module.exports = {
  reserveInventory,
  releaseInventory
}
