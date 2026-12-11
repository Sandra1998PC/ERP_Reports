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

// get Shops data
export const getShopsDataAPI = async (dbCode,reqBody) => {
    return await commonAPI("POST",`https://reports.pensoft.in/api/General/Post?Con=${dbCode}&Procedure=Proc_API_Report`,reqBody)
};

// Sales statement report data
export const getSalesStatementReportDataAPI = async (dbCode,reqBody) => {
    return await commonAPI("POST",`https://reports.pensoft.in/api/General/Post?Con=${dbCode}&Procedure=Proc_API_GetSalesStatement`,reqBody)
};