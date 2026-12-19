const request = require("supertest");

const Outlet = require("../../models/Outlet");

const {
  getCache,
  setCache
}  = require("../../utils/cache")

jest.mock("../../models/Outlet");

jest.mock("../../utils/cache");

const app = require('../../../app')


//Directly mount controller for isolated testing.
// Authengicaion is tested seperately.

describe('GET /outlet/getall', () => {
  
  beforeEach(
    ()=> {
      jest.clearAllMocks();
    }
  );

  //TEST 1: Get all outlets without pagination

  test("Should retrieve all outlets",async()=>{
    const mockOutlets = [
        { name: "Pizza Palace", city: "Guntur", area: "Lakshmipuram" },
        { name: "Burger House", city: "Vijayawada", area: "Benz Circle" }
      ];
      
      getCache.mockResolvedValue(null);

      const populate = jest.fn()
        .mockResolvedValue(mockOutlets);

    Outlet.find.mockReturnValue(
      {
        populate
      }
    )


    setCache.mockResolvedValue(undefined);

    const response = await request(app)
          .get('/outlet/getall');
    console.log(response.body)
    expect(response.status).toBe(200);
    
    expect(response.body.outlets).toHaveLength(2);
    
    expect(response.body.source).toBe("mongoDB");

    expect(getCache).toHaveBeenCalledWith("outlets:all");

    expect(setCache).toHaveBeenCalled();
  })
  
  // TEST 2: Get Outlets by pagination.
  
  test("Should retrieve paginated outlets", async()=>{
    const mockOutlets = [
      { name: "Food Hub", city: "Amaravati", area: "Mangalagiri" },
      { name: "Tasty Bites", city: "Guntur", area: "Brodipet" },
      { name: "Spicy Kitchen", city: "Vijayawada", area: "Governorpet" },
      { name: "Royal Meals", city: "Hyderabad", area: "Madhapur" },
      { name: "Fresh Foods", city: "Guntur", area: "Arundelpet" },
      { name: "Cafe Delight", city: "Hyderabad", area: "Kukatpally" },
      { name: "Food Junction", city: "Amaravati", area: "Tadepalli" },
      { name: "Grill House", city: "Vijayawada", area: "Patamata" }
      
    ];

    // Redis cache miss

    getCache.mockResolvedValue(null);

    // Mock mongodb query chain

    const limit = jest.fn().mockResolvedValue(mockOutlets);

    const skip = jest.fn().mockReturnValue({limit});

    const sort = jest.fn().mockReturnValue({skip});
    
    const populate = jest.fn().mockReturnValue({sort});

    Outlet.find.mockReturnValue(
      {
        populate
      }
    )

    // Mock total outlet count
    Outlet.countDocuments.mockResolvedValue(10);

    //Mock RedisCache storage
    setCache.mockResolvedValue(undefined);



    // Send paginated API request

    const response = await request(app)
          .get('/outlet/getall?page=1&limit=8');

    // Check HTTP response
    expect(response.status).toBe(200);
    expect(response.body.outlets).toHaveLength(8);
    expect(response.body.source).toBe("mongoDB");


    // check pagination deatils

    expect(response.body.pagination).toEqual(
      {
        currentPage:1,
        limit:8,
        totalItems:10,
        totalPages:2,
        hasNextPage:true,
        hasPreviousPage:false
      }
    )
    // Check mongoDB function calls

    expect(Outlet.find).toHaveBeenCalledWith({});

    expect(Outlet.countDocuments).toHaveBeenCalledWith({});

    // check pagination query execution

    expect(skip).toHaveBeenCalledWith(0);

    expect(limit).toHaveBeenCalledWith(8);

    // check Redis calls

    expect(getCache).toHaveBeenCalledWith(
      'outlet:page:1:limit:8:search:'
    );
    expect(setCache).toHaveBeenCalled();
  })
});
