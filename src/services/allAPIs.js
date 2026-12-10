import commonAPI from "./commonAPI"

// get shop status
export const getShopStatusAPI = async (dbCode,reqBody) => {
        return await commonAPI("POST",`/api/General/Post?Con=${dbCode}&Procedure=Proc_API_ShopStatusReport`,reqBody)
    };

// cash closing API
export const cashClosingAPI = async (dbCode,reqBody) => {
    return await commonAPI("POST",`/api/General/Post?Con=${dbCode}&Procedure=Proc_API_CashClosing`,reqBody)
};

// get Sales Day book data
export const getDayBookFirstPageDataAPI = async (dbCode,reqBody) => {
    return await commonAPI("POST",`/api/General/Post?Con=${dbCode}&Procedure=Proc_API_SalesDayBook`,reqBody)
};