const mongoose = require('mongoose');

const inventoryReservationSchema = new mongoose.Schema(
  {
    orderId:{
      type:String,
      required:true,
      unique:true,
      index:true
    },
    outletId:{
      type:mongoose.Schema.Types.ObjectId,
      ref:'outlet',
      required:true
    },
    items:[
      {
        itemsId:{
          type:mongoose.Schema.Types.ObjectId,
          ref:'MenuItem',
          required:true
        },
        quantity:{
          type:Number,
          required:true,
          min:1
        }
      }
    ],
    status:{
      type:String,
      enum:["RESERVED","CONFIRMED","RELEASED","EXPIRED"],
      default:"RESERVED"
    },
    expiresAt:{
      type:Date,
      required:true
    }
  },
  {
    timestamps:true
  }
)

module.exports = mongoose.model("InventoryReservation",inventoryReservationSchema)