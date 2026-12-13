const{
  reserveInventory,
  releaseInventory
} = require('../service/inventoryService');

const reserveStock = async (req,res)=>{
  try {
    const{ orderId,
      outletId,
      items
    } = req.body;

    if(
      !orderId ||
      !outletId ||
      !Array.isArray(items) ||
      items.length ===0 || 
      !items.every(item => item.itemId && item.quantity !== undefined)){
        return res.status(400).json(
          {
            message:'Invalid inventory reservation request'
          }
        )
      }

      const reservation = await reserveInventory(
        {
          orderId,
          outletId,
          items
        }
      );

      return res.status(200).json(
        {
          message: 'Inventory reserved successfully',
          reservation
        }
      )
  } catch (error) {
    console.error("Inventory reservation error:",error);

    const insufficientStock = error.message.startsWith('INSUFFICIENT_STOCK:');

    return res.status(
      insufficientStock? 409 : 500
    ).json(
      {
        code:insufficientStock ? "INSUFFICIENT_STOCK" : "INVENTORY_RESERVATION_FAILED",
        message: insufficientStock ? "One or more itmes are unavailable or have insufficient stock." : error.message
      }
    )
  }
}

const releaseStock = async(req,res)=>{
  try {
    const {orderId} = req.body;
    if(!orderId){
      return res.status(400).json(
        {
          message:'Order ID is required!'
        }
      )
    }

    const result = await releaseInventory(orderId);

    return res.status(200).json(
      {
        message:"Inventory release processed",
        ...result
      }
    )
  } catch (error) {
    console.error("Inventory release error:",error);
    return res.status(500).json(
      {
        message:"Internal server Error, Failed to release inventory"
      }
    ) 
  }
}

module.exports ={
  reserveStock,
  releaseStock
}