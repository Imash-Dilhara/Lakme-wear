import './addDesignCategory.css';
import axios from 'axios'

import { useState , useEffect } from 'react';

const api_url = import.meta.env.VITE_API_URL;

export default function AddDesignCategory(){

    const [addingType , setAddingType] = useState('');
    const [types , setTypes] = useState([]);

    useEffect(() => {
        const fetchCategory = async() => {
            try{
                const response = await axios.get(`${api_url}/api/getAll-category`);
                setTypes(response.data);

            }catch(e){
                console.error('fetch all category : ' , e);
            }
        };

        fetchCategory();
    } , []);

    const handleCategory = async() => {
        if(addingType.trim() !== ''){
            try{
                const addCategory = await axios.post(`${api_url}/api/add-category` , {
                    categoryName: addingType
                });
                setAddingType('');

                const getAll = await axios.get(`${api_url}/api/getAll-category`);
                setTypes(getAll.data);
            }catch(e){
                console.error(e);
                alert('Some error to upload to DB!')
            }
        }
    }

    const handleRemoveCategory = async(type_id) => {
        try{
            if(confirm("Do you want to remove this category ? ")){
                
                const response = await axios.delete(`${api_url}/api/remove-category/${type_id}`);

                if(response.data.success){
                    const updateTypes = types.filter((item) =>  item !== type_id);
                    setTypes(updateTypes);
                }
            }
        }catch(e){
            console.error('Remove Category : ',e);
            alert("Faild remove category!");
        }
    }

    return <div id="design-category" className="design-type-main-box">
        <h1>Design Category</h1>

        <div className="creat-type-content-box">
            <label htmlFor="createCategory">Create Design Category : </label>
            <input 
                id='createCategory' 
                value={addingType} 
                type="text" 
                placeholder='New design type...' 
                onChange={(e) => setAddingType(e.target.value)}
            />
            <button onClick={handleCategory}>+</button>
        </div>

        <div className="category-content-box">
            {types.map((type , index) => (
                <div key={index} className="type-box">
                    <div className="type-content-box">{type.type}</div>
                    <p onClick={() => handleRemoveCategory(type.id)}>X</p>
                </div>
            ))}
        </div>
    </div>
}