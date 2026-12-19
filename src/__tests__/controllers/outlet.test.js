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
        {
            name: "Pizza Palace",
            city: "Guntur",
            area: "Lakshmipuram"
        },
        {
            name: "Burger House",
            city: "Vijayawada",
            area: "Benz Circle"
        }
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
});
